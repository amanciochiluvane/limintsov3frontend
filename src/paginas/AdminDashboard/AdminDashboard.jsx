import React, { useState } from 'react';
import SidebarAdmin from './SidebarAdmin.jsx';
import MainStats from './MainStats.jsx';
import ManagersList from './ManagersList.jsx';
import EventsList from './EventsList.jsx';
import UsersList from './UsersList.jsx';
import WhatsAppTemplateManager from './WhatsappTemplateManager.jsx';
import AdminTemplates from './AdminTemplates.jsx';
import './styles/AdminDashboard.css';
import { usePacotes } from '../../hooks/usePacotes.js';

const AdminDashboard = () => {
  const [activeSection, setActiveSection] = useState('main');
  const { data: pacotes = [] } = usePacotes();

  const renderSection = () => {
    switch (activeSection) {
      case 'main':
        return <MainStats />;
      case 'managers':
        return <ManagersList />;
      case 'events':
        return <EventsList />;
      case 'users':
        return <UsersList />;
      case 'whatsapp':
        return <WhatsAppTemplateManager pacotes={pacotes} />;
      case 'templates_convite':
        return <AdminTemplates />;
      default:
        return <MainStats />;
    }
  };

  return (
    <div className="admin-dashboard">
      {/* O "Envio manual" deixou de ser uma secção aqui dentro: passou a ser
          uma página própria em /admin/envio-manual (ver SidebarAdmin). */}
      <SidebarAdmin setActiveSection={setActiveSection} activeSection={activeSection} />
      <div className="dashboard-content">
        {renderSection()}
      </div>
    </div>
  );
};

export default AdminDashboard;
