import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaBars, FaTimes, FaUser, FaUserTie } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import logo from "../../assets/Logo.png";
import "./HeaderLandingPage.css";

export default function HeaderLandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  // Efeito de scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Fechar menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target) && 
          !event.target.classList.contains('burgerMenu')) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (location.state?.showToast) {
      toast.info("Para criar conta, selecione um pacote ou escolha a opção de gestor de eventos", {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
        style: {
          backgroundColor: "#ffffff",
          color: "#E9BE5D",
          fontSize: "16px",
          fontWeight: "500",
        },
        iconTheme: {
          primary: "#ffffff",
          secondary: "#E9BE5D",
        },
      });
      navigate('/', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  const handleSignupClick = () => {
    toast.info("Por favor, selecione o pacote primeiro, para criar a conta!", {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      progress: undefined,
      theme: "colored",
      style: {
        backgroundColor: "#ffffff",
        color: "#E9BE5D",
        fontSize: "16px",
        fontWeight: "500",
      },
      iconTheme: {
        primary: "#ffffff",
        secondary: "#E9BE5D", 
      },
    });

    const categoryTabs = document.querySelector(".section-title5.scrolldoevento");
    if (categoryTabs) {
      categoryTabs.scrollIntoView({ behavior: "smooth" });
      setMenuOpen(false);
    }
  };

  const handleEventManagerClick = () => {
    navigate("/criar-conta", { state: { is_event_manager: true } });
    setMenuOpen(false);
  };

  const menuVariants = {
    hidden: { opacity: 0, y: -20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        type: "spring",
        damping: 20,
        stiffness: 300
      }
    },
    exit: { opacity: 0, y: -20 }
  };

  const buttonHover = {
    scale: 1.05,
    transition: { duration: 0.2 }
  };

  const buttonTap = {
    scale: 0.95
  };

  return (
    <motion.div 
      className={`allHeaderLandingPage ${scrolled ? "scrolled" : ""}`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 100, damping: 15 }}
    >
      <div className="headerLandingPage">
        <motion.img 
          src={logo} 
          alt="Logotipo" 
          className="logo" 
          whileHover={{ scale: 1.05 }}
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer' }}
        />

        <motion.div 
          className="burgerMenu" 
          onClick={() => setMenuOpen(!menuOpen)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {menuOpen ? <FaTimes /> : <FaBars />}
        </motion.div>

        <div className="authActionsDesktop">
          <motion.a 
            href="/login" 
            className="authActionsLogin"
            whileHover={buttonHover}
            whileTap={buttonTap}
          >
            <FaUser className="icon" /> Login
          </motion.a>
          <motion.button 
            onClick={handleSignupClick} 
            className="authActionsSignUp"
            whileHover={buttonHover}
            whileTap={buttonTap}
          >
            Criar Conta
          </motion.button>
          <motion.button
            onClick={handleEventManagerClick}
            className="authActionsEventManager"
            whileHover={buttonHover}
            whileTap={buttonTap}
          >
            <FaUserTie className="icon" /> Sou Gestor
          </motion.button>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div 
              className="authActionsMobile"
              ref={menuRef}
              variants={menuVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <motion.a 
                href="/login" 
                className="authActionsLogin"
                whileHover={{ x: 5 }}
              >
                <FaUser className="icon" /> Login
              </motion.a>
              <motion.button 
                onClick={handleSignupClick} 
                className="authActionsSignUp"
                whileHover={{ x: 5 }}
              >
                Criar Conta
              </motion.button>
              <motion.button
                onClick={handleEventManagerClick}
                className="authActionsEventManager"
                whileHover={{ x: 5 }}
              >
                <FaUserTie className="icon" /> Sou Gestor
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ToastContainer
        style={{ zIndex: 9999456 }}
        position="top-right"
        autoClose={6000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </motion.div>
  );
}