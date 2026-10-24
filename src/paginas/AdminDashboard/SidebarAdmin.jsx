import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './styles/SidebarAdmin.css';
import { Home, People, Event, Logout, Menu, Close } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { WhatsApp } from '@mui/icons-material';
import { Inbox } from '@mui/icons-material';
import { Send } from '@mui/icons-material';
import { AutoAwesomeMosaic } from '@mui/icons-material';

const SidebarAdmin531 = ({ setActiveSection, activeSection }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [hoveredItem, setHoveredItem] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);

    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Itens com "route" navegam para uma página própria (sem refresh, via router).
  const menuItems = [
    { id: 'main', icon: <Home />, label: 'Tela Principal' },
    { id: 'managers', icon: <People />, label: 'Gestores' },
    { id: 'events', icon: <Event />, label: 'Eventos' },
    { id: 'users', icon: <People />, label: 'Aprovar Usuários' },
    { id: 'whatsapp', icon: <WhatsApp />, label: 'Whatsapp' },
    { id: 'templates_convite', icon: <Inbox />, label: 'Templates' },
    { id: 'envio_mensagens_manuais', icon: <Send />, label: 'Envio manual', route: '/admin/envio-manual' },
    { id: 'catalogo_convites', icon: <AutoAwesomeMosaic />, label: 'Catálogo de convites', route: '/admin/catalogo-convites' },
  ];

  const toggleMobileMenu = () => setMobileOpen(!mobileOpen);

  const handleItemClick = (item) => {
    if (item.route) {
      navigate(item.route);
    } else {
      setActiveSection(item.id);
    }
    if (isMobile) setMobileOpen(false);
  };

  const isItemActive = (item) =>
    item.route ? location.pathname.startsWith(item.route) : activeSection === item.id;

  return (
    <>
      {/* Mobile Hamburger Button */}
      {isMobile && (
        <motion.button
          className="mobile-menu-button531"
          onClick={toggleMobileMenu}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          {mobileOpen ? <Close /> : <Menu />}
        </motion.button>
      )}

      {/* Sidebar */}
      <motion.div
        className={`sidebar531 ${isMobile ? 'mobile531' : ''} ${mobileOpen ? 'mobile-open531' : ''}`}
        initial={{ opacity: 0, x: -20 }}
        animate={{
          opacity: 1,
          x: 0,
          width: isMobile ? (mobileOpen ? '250px' : '0') : '250px'
        }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          className="sidebar531-header531"
          whileHover={{ scale: 1.02 }}
        >
          <div className="logo531-container531">
            <motion.div
              className="logo531-circle531"
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <span>👋</span>
            </motion.div>
            <h2>Painel Admin</h2>
          </div>
        </motion.div>

        <ul className="sidebar531-menu531">
          {menuItems.map((item) => (
            <motion.li
              key={item.id}
              className={`sidebar531-item531 ${isItemActive(item) ? 'active531' : ''}`}
              onClick={() => handleItemClick(item)}
              onHoverStart={() => !isMobile && setHoveredItem(item.id)}
              onHoverEnd={() => !isMobile && setHoveredItem(null)}
              whileHover={{ backgroundColor: !isMobile ? 'rgba(233, 190, 93, 0.1)' : 'none' }}
              transition={{ duration: 0.2 }}
            >
              <div className="item531-content531">
                <motion.div
                  className="sidebar531-icon531"
                  animate={{
                    color: isItemActive(item) || hoveredItem === item.id ? '#e9be5d' : '#666'
                  }}
                >
                  {item.icon}
                </motion.div>
                <motion.span
                  className="item531-text531"
                  animate={{
                    color: isItemActive(item) ? '#e9be5d' : '#555',
                    fontWeight: isItemActive(item) ? '600' : '500'
                  }}
                >
                  {item.label}
                </motion.span>
              </div>
              {isItemActive(item) && (
                <motion.div
                  className="active531-indicator531"
                  layoutId="activeIndicator"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </motion.li>
          ))}
        </ul>

        <motion.div
          className="sidebar531-footer531"
          whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
        >
          <div className="user531-profile531">
            <motion.div
              className="profile531-avatar531"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              AD
            </motion.div>
            <div className="profile531-info531">
              <span className="profile531-name531">Admin User</span>
              <motion.button
                className="logout-button531"
                whileHover={{ scale: 1.05, color: '#e9be5d' }}
              >
                <Logout fontSize="small" />
                <span>Sair</span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Overlay para mobile */}
      {isMobile && mobileOpen && (
        <motion.div
          className="sidebar-overlay531"
          onClick={toggleMobileMenu}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          exit={{ opacity: 0 }}
        />
      )}
    </>
  );
};

export default SidebarAdmin531;
